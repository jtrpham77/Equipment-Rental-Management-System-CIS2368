from flask import Flask, jsonify, request
from mysql.connector import Error, IntegrityError
import crudops

# Create the Flask application
app = Flask(__name__)


# ---------------------------------------------------------------
# Error handlers: turn Python errors into clean JSON responses
# ---------------------------------------------------------------
@app.errorhandler(ValueError)          # bad input or a broken business rule
def handle_value_error(e):
    return jsonify({'error': str(e)}), 400


@app.errorhandler(crudops.NotFoundError)   # record does not exist
def handle_not_found(e):
    return jsonify({'error': str(e)}), 404


@app.errorhandler(ConnectionError)     # cannot reach the database
def handle_connection_error(e):
    return jsonify({'error': str(e)}), 500


@app.errorhandler(IntegrityError)      # duplicate email, bad foreign key, record still in use
def handle_integrity_error(e):
    return jsonify({'error': 'Database rule violated (duplicate value, invalid reference, '
                             'or the record is still used by other records): ' + str(e)}), 400


@app.errorhandler(Error)               # any other database error
def handle_db_error(e):
    return jsonify({'error': 'Database error: ' + str(e)}), 500


# ---------------------------------------------------------------
# Helpers for reading the request
# ---------------------------------------------------------------

# Read the JSON body and make sure all required fields are present
def get_body(required_fields):
    data = request.get_json(silent=True)
    if not data:
        raise ValueError('Request body must be JSON')
    missing = [f for f in required_fields if f not in data]
    if missing:
        raise ValueError('Missing fields: ' + ', '.join(missing))
    return data


# Read the record id from ?id=1 in the URL, or from the JSON body
def get_record_id():
    record_id = request.args.get('id')
    if record_id is None:
        body = request.get_json(silent=True) or {}
        record_id = body.get('id')
    return record_id


# ---------------------------------------------------------------
# Health check
# ---------------------------------------------------------------
@app.route('/health', methods=['GET'])
def health():
    conn = crudops.get_connection()
    if conn is None:
        return jsonify({'status': 'error', 'detail': 'Database connection failed'}), 500
    conn.close()
    return jsonify({'status': 'ok', 'database': 'connected'}), 200


# ---------------------------------------------------------------
# CRUD for customer, category, equipment (same four methods for each)
#   GET    /api/<table>            -> all records
#   GET    /api/<table>?id=1       -> one record
#   POST   /api/<table>            -> create (JSON body with all fields)
#   PUT    /api/<table>            -> update (JSON body with id + all fields)
#   DELETE /api/<table>?id=1       -> delete
# ---------------------------------------------------------------
def simple_crud(table):
    fields = crudops.TABLES[table]

    if request.method == 'GET':
        record_id = get_record_id()
        if record_id is None:
            return jsonify(crudops.get_all(table)), 200
        return jsonify(crudops.require_exists(table, record_id)), 200

    if request.method == 'POST':
        data = get_body(fields)
        new_id = crudops.create_row(table, data)
        return jsonify({'message': f'{table} created', 'id': new_id}), 201

    if request.method == 'PUT':
        data = get_body(['id'] + fields)
        crudops.require_exists(table, data['id'])
        crudops.update_row(table, data['id'], data)
        return jsonify({'message': f'{table} updated'}), 200

    # DELETE
    record_id = get_record_id()
    if record_id is None:
        raise ValueError('Provide the id of the record to delete, e.g. ?id=1')
    crudops.require_exists(table, record_id)
    crudops.delete_row(table, record_id)
    return jsonify({'message': f'{table} deleted'}), 200


@app.route('/api/customer', methods=['GET', 'POST', 'PUT', 'DELETE'])
def customer_api():
    return simple_crud('customer')


@app.route('/api/category', methods=['GET', 'POST', 'PUT', 'DELETE'])
def category_api():
    return simple_crud('category')


@app.route('/api/equipment', methods=['GET', 'POST', 'PUT', 'DELETE'])
def equipment_api():
    return simple_crud('equipment')


# ---------------------------------------------------------------
# Rental and return transactions
#   GET    /api/rental                  -> all rentals
#   GET    /api/rental?id=1             -> one rental
#   GET    /api/rental?customerid=1     -> rentals of one customer
#   POST   /api/rental                  -> create (customerid, equipmentid, quantity)
#   DELETE /api/rental?id=1             -> delete
# /api/return works exactly the same way.
# ---------------------------------------------------------------
def transaction_api(table, create_function, delete_function):
    if request.method == 'GET':
        record_id = request.args.get('id')
        customerid = request.args.get('customerid')
        rows = crudops.get_transactions(table, record_id, customerid)
        if record_id is not None:
            if not rows:
                raise crudops.NotFoundError('Transaction not found')
            return jsonify(rows[0]), 200
        return jsonify(rows), 200

    if request.method == 'POST':
        data = get_body(['customerid', 'equipmentid', 'quantity'])
        new_id = create_function(data['customerid'], data['equipmentid'], data['quantity'])
        return jsonify({'message': 'Transaction created', 'id': new_id}), 201

    # DELETE
    record_id = get_record_id()
    if record_id is None:
        raise ValueError('Provide the id of the transaction to delete, e.g. ?id=1')
    delete_function(record_id)
    return jsonify({'message': 'Transaction deleted'}), 200


@app.route('/api/rental', methods=['GET', 'POST', 'DELETE'])
def rental_api():
    return transaction_api('rentaltransaction', crudops.create_rental, crudops.delete_rental)


@app.route('/api/return', methods=['GET', 'POST', 'DELETE'])
def return_api():
    return transaction_api('returntransaction', crudops.create_return, crudops.delete_return)


# ---------------------------------------------------------------
# Views
# ---------------------------------------------------------------

# GET /api/customer/rentals?customerid=1 : what a customer currently has rented
@app.route('/api/customer/rentals', methods=['GET'])
def customer_rentals():
    customerid = request.args.get('customerid') or request.args.get('id')
    if customerid is None:
        raise ValueError('Provide customerid, e.g. ?customerid=1')
    crudops.require_exists('customer', customerid)
    return jsonify(crudops.get_customer_rentals(customerid)), 200


# GET /api/inventory : current inventory of all equipment
@app.route('/api/inventory', methods=['GET'])
def inventory():
    return jsonify(crudops.get_inventory()), 200


# Start the web server when this file is run directly
if __name__ == '__main__':
    app.run(debug=True)